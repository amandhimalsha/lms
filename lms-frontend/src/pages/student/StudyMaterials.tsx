import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemButton,
  TextField,
  Card,
  CardContent,
  CardActions,
  IconButton,
  Button,
  Breadcrumbs,
  Link,
  Grid,
  CircularProgress,
  Alert,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Select,
  MenuItem,
  TableContainer,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  LinearProgress,
  SelectChangeEvent,
} from '@mui/material';
import {
  Folder as FolderIcon,
  Description as FileIcon,
  Class as ClassIcon,
  InsertDriveFile as DriveIcon,
  Link as LinkIcon,
  Search as SearchIcon,
  NavigateNext as NavigateNextIcon,
  Assignment as AssignmentIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Visibility as EyeIcon
} from '@mui/icons-material';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import DescriptionIcon from '@mui/icons-material/Description';

interface Course {
  id: number;
  title: string;
  description: string | null;
  lecturer_id: number;
  created_at: string;
  updated_at: string;
}

interface CourseWeek {
  id: number;
  course_id: number;
  title: string;
  description: string;
  week_number: number;
  created_at?: string;
  updated_at?: string;
}

interface CourseMaterial {
  id: number;
  week_id: number;
  title: string;
  description: string;
  material_type: string;
  content: string;
  created_at?: string;
  updated_at?: string;
  submissions?: AssignmentSubmission[]
}

interface AssignmentSubmission {
  id?: number;
  assignment_id: number;
  student_id?: number;
  submission_url: string;
  submitted_at?: string;
  updated_at?: string;
  status?: string;
  grade?: string;
  feedback?: string;
}

interface SubmissionRowType {
  assignmentTitle: string;
  course: string;
  submittedDate: string;
  status: string;
  grade: string;
}

const StudyMaterials: React.FC = () => {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [courseWeeks, setCourseWeeks] = useState<CourseWeek[]>([]);
  const [selectedWeek, setSelectedWeek] = useState<CourseWeek | null>(null);
  const [materials, setMaterials] = useState<CourseMaterial[]>([]);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [searchQuery, setSearchQuery] = useState('');

  // Assignment submission states
  const [submissionDialogOpen, setSubmissionDialogOpen] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState<CourseMaterial | null>(null);
  const [submissionUrl, setSubmissionUrl] = useState('');
  const [submissionLoading, setSubmissionLoading] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [currentSubmission, setCurrentSubmission] = useState<AssignmentSubmission | null>(null);

  const [showReport, setShowReport] = useState(false);
  const [term, setTerm] = useState("1");
  const [submissionRows, setSubmissionRows] = useState<SubmissionRowType[]>([]);
  const [submissionRate, setSubmissionRate] = useState<number>(0);
  const [assignmentCount, setAssignmentCount] = useState<number>(0);

  useEffect(() => {
    fetchCourses();
  }, []);

  useEffect(() => {
    if (selectedCourse) {
      fetchCourseWeeks(selectedCourse.id);
    } else {
      setCourseWeeks([]);
      setSelectedWeek(null);
      setMaterials([]);
    }
  }, [selectedCourse]);

  useEffect(() => {
    if (selectedWeek) {
      fetchCourseMaterials(selectedWeek.id);
    } else {
      setMaterials([]);
    }
  }, [selectedWeek]);

  const fetchCourses = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:8000/courses/', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setCourses(response.data);
      setError(null);
    } catch (err) {
      console.error('Error fetching courses:', err);
      setError('Failed to load courses. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  const fetchCourseWeeks = async (courseId: number) => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`http://localhost:8000/course-weeks/course/${courseId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      // Sort weeks by week_number
      const sortedWeeks = response.data.sort(
        (a: CourseWeek, b: CourseWeek) => a.week_number - b.week_number
      );
      
      setCourseWeeks(sortedWeeks);
      setSelectedWeek(null);
      setError(null);
    } catch (err) {
      console.error('Error fetching course weeks:', err);
      setError('Failed to load course weeks. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  const fetchCourseMaterials = async (weekId: number) => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`http://localhost:8000/course-materials/week/${weekId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setMaterials(response.data);
      setError(null);
    } catch (err) {
      console.error('Error fetching course materials:', err);
      setError('Failed to load course materials. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  const fetchAssignmentSubmission = async (assignmentId: number) => {
    setSubmissionLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(
        `http://localhost:8000/assignments/material/${assignmentId}/my-submission`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setCurrentSubmission(response.data);
      setSubmissionUrl(response.data.submission_url);
      setSubmissionError(null);
    } catch (err) {
      console.error('Error fetching submission:', err);
      // If 404, it means no submission exists yet
      if (err.response && err.response.status === 404) {
        setCurrentSubmission(null);
        setSubmissionUrl('');
      } else {
        setSubmissionError('Failed to load your submission. Please try again.');
      }
    } finally {
      setSubmissionLoading(false);
    }
  };

  const deleteAssignmentSubmission = async (submissionId: number) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.delete(
        `http://localhost:8000/assignments/submissions/${submissionId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      window.location.reload();
    } catch (err) {
      console.error('Error fetching submission:', err);
    }
  };

  const getReportData = async (course_id: number, term: number) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(
        `http://localhost:8000/assignments/course/${course_id}/${term}/my-submission`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setSubmissionRows(response.data)
    } catch (err) {
      console.error('Error fetching submission:', err);
    }
  };

  const getAssignmentCount = async (course_id: number, term: number) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(
        `http://localhost:8000/assignments/course/${course_id}/${term}/assignments`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      let rate = submissionRows.length * 100 / response.data

      setSubmissionRate(rate)
      setAssignmentCount(response.data)
    } catch (err) {
      console.error('Error fetching submission:', err);
    }
  };

  const handleCourseClick = (course: Course) => {
    setSelectedCourse(course);
  };

  const handleBackToCourses = () => {
    setSelectedCourse(null);
  };

  const handleWeekClick = (week: CourseWeek) => {
    setSelectedWeek(week);
  };

  const handleBackToWeeks = () => {
    setSelectedWeek(null);
  };

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(event.target.value);
  };

  // Assignment submission handlers
  const handleOpenSubmissionDialog = (assignment: CourseMaterial) => {
    setSelectedAssignment(assignment);
    setSubmissionUrl('');
    setSubmissionError(null);
    fetchAssignmentSubmission(assignment.id);
    setSubmissionDialogOpen(true);
  };

  const handleCloseSubmissionDialog = () => {
    setSubmissionDialogOpen(false);
    setSelectedAssignment(null);
    setCurrentSubmission(null);
  };

  const handleSubmissionUrlChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSubmissionUrl(event.target.value);
  };

  const handleSubmitAssignment = async () => {
    if (!selectedAssignment || !submissionUrl) return;

    setSubmissionLoading(true);
    setSubmissionError(null); // Clear previous errors
    
    try {
      // Validate URL format
      if (!submissionUrl.startsWith('https://drive.google.com/')) {
        setSubmissionError('Please enter a valid Google Drive URL');
        setSubmissionLoading(false);
        return;
      }
      
      const token = localStorage.getItem('token');
      
      // Create the submission data
      const submissionData = {
        assignment_id: selectedAssignment.id,
        submission_url: submissionUrl.trim() // Trim whitespace
      };
      
      console.log('Submitting assignment with data:', submissionData);
      
      const response = await axios.post(
        'http://localhost:8000/assignments/submit',
        submissionData,
        {
          headers: { 
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
        }
      );
      
      console.log('Assignment submission response:', response.data);
      
      // Refresh the submission
      fetchAssignmentSubmission(selectedAssignment.id);
      
      // Success message
      setSubmissionError(null);
      
      // Close the dialog
      handleCloseSubmissionDialog();
    } catch (err: any) {
      console.error('Error submitting assignment:', err);
      
      // Extract error message from response if available
      const errorMessage = err.response?.data?.detail 
        ? err.response.data.detail 
        : 'Failed to submit your assignment. Please try again.';
      
      setSubmissionError(errorMessage);
    } finally {
      setSubmissionLoading(false);
    }
  };

  // Helper function to get material type icon
  const getMaterialTypeIcon = (type: string) => {
    switch (type) {
      case 'link':
        return <LinkIcon color="primary" sx={{ mr: 1 }} />;
      case 'drive_url':
      case 'gdrive':
        return <DriveIcon color="primary" sx={{ mr: 1 }} />;
      case 'assignment':
        return <AssignmentIcon color="primary" sx={{ mr: 1 }} />;
      default:
        return <DriveIcon color="primary" sx={{ mr: 1 }} />;
    }
  };

  // Helper function to get material type label
  const getMaterialTypeLabel = (type: string) => {
    switch (type) {
      case 'link':
        return 'Web Link';
      case 'drive_url':
      case 'gdrive':
        return 'Google Drive';
      case 'assignment':
        return 'Assignment';
      default:
        return type.charAt(0).toUpperCase() + type.slice(1);
    }
  };

  // Render functions
  const renderCoursesList = () => {
    if (loading && courses.length === 0) {
      return (
        <Box sx={{ display: 'flex', justifyContent: 'center', my: 4 }}>
          <CircularProgress />
        </Box>
      );
    }

    if (error && courses.length === 0) {
      return (
        <Alert severity="error" sx={{ my: 2 }}>
          {error}
        </Alert>
      );
    }

    const filteredCourses = courses.filter(course => 
      course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (course.description && course.description.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    if (filteredCourses.length === 0) {
      return (
        <Paper sx={{ p: 3, textAlign: 'center' }}>
          <Typography variant="h6" gutterBottom>
            No courses found
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {searchQuery ? 'Try a different search term.' : 'You are not enrolled in any courses yet.'}
          </Typography>
        </Paper>
      );
    }

    return (
      <Grid container spacing={3}>
        {filteredCourses.map((course) => (
          <Grid item xs={12} sm={6} md={4} key={course.id}>
            <Card 
              sx={{ 
                height: '100%', 
                display: 'flex', 
                flexDirection: 'column',
                transition: 'transform 0.2s',
                '&:hover': {
                  transform: 'translateY(-4px)',
                  boxShadow: 3,
                },
                cursor: 'pointer'
              }}
              onClick={() => handleCourseClick(course)}
            >
              <CardContent sx={{ flexGrow: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <ClassIcon color="primary" sx={{ mr: 1 }} />
                  <Typography variant="h6" component="h2">
                    {course.title}
                  </Typography>
                </Box>
                <Typography variant="body2" color="text.secondary">
                  {course.description || 'No description available'}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    );
  };

  const renderWeeksList = () => {
    if (!selectedCourse) return null;

    if (loading && courseWeeks.length === 0) {
      return (
        <Box sx={{ display: 'flex', justifyContent: 'center', my: 4 }}>
          <CircularProgress />
        </Box>
      );
    }

    const filteredWeeks = courseWeeks.filter(week => 
      week.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      week.description.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
      <Box>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
          <Button 
            variant="outlined" 
            onClick={handleBackToCourses}
            sx={{ mr: 2 }}
          >
            Back to Courses
          </Button>
          <Typography variant="h5" component="h1" sx={{ flexGrow: 1 }}>
            {selectedCourse.title} - Weeks
          </Typography>
        </Box>

        {error && (
          <Alert severity="error" sx={{ my: 2 }}>
            {error}
          </Alert>
        )}


        <Grid
          container
          direction="row"
          sx={{
            justifyContent: "flex-end",
            alignItems: "center",
          }}
        >
            <Button 
              size="small" 
              variant="contained"
              onClick={() => showReportView()}
              sx={{ mr: 1 }}
            >
              {showReport ? "Close Report" : "View Report"}
            </Button>
        </Grid>

        {showReport ? <Paper style={{width: '1024px', marginTop: '20px', marginBottom: '20px', padding: '15px'}}>
          <Typography variant="h6">
            Student Information
          </Typography>
          <Typography variant="body2" color="text.secondary">
            User Name: {user?.first_name} {user?.last_name}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Enrollment Number: {user?.student_profile?.enrollment_number}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Email Address: {user?.email}
          </Typography>
          {/* <br/> */}
          <Grid
            container
            direction="row"
            sx={{
              justifyContent: "center",
              alignItems: "center",
            }}
          >
              <Typography variant="h6">
              Select Term:
            </Typography>
            <Select
              labelId="demo-simple-select-label"
              id="demo-simple-select"
              value={term}
              label="Term"
              onChange={handleTermChange}
            >
              <MenuItem value={1}>1st Term (1 week-19 week)</MenuItem>
              <MenuItem value={2}>2st Term (20 week-38 week)</MenuItem>
              <MenuItem value={3}>3st Term (39 week-58 week)</MenuItem>
            </Select>
            <Button 
              size="small" 
              variant="contained"
              onClick={() => generateReport(selectedCourse.id, term)}
              sx={{ mr: 1 }}
            >
              Generate
            </Button>
          </Grid>
          <TableContainer component={Paper} style={{maxHeight: '300px'}}>
            <Table sx={{ minWidth: 650 }} aria-label="simple table">
              <TableHead>
                <TableRow>
                  <TableCell>Assignment Title</TableCell>
                  <TableCell align="right">Course</TableCell>
                  <TableCell align="right">Submitted Date</TableCell>
                  <TableCell align="right">Status</TableCell>
                  <TableCell align="right">Grade</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {submissionRows.map((row, index) => (
                  <TableRow
                    key={index}
                    sx={{ '&:last-child td, &:last-child th': { border: 0 } }}
                  >
                    <TableCell component="th" scope="row">
                      {row.assignmentTitle}
                    </TableCell>
                    <TableCell align="right">{row.course}</TableCell>
                    <TableCell align="right">{row.submittedDate}</TableCell>
                    <TableCell align="right">{row.status}</TableCell>
                    <TableCell align="right">{row.grade}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          {submissionRate !=0 ? <>
            <Grid
            container
            direction="row"
            sx={{
              justifyContent: "flex-start",
              alignItems: "center",
            }}
          >
              <Typography variant="h6">
              Assignment count : 
            </Typography>
            <Typography variant="body2" color="text.secondary">
            {assignmentCount}
          </Typography>
          </Grid>
          <Grid
            container
            direction="row"
            sx={{
              justifyContent: "flex-start",
              alignItems: "center",
            }}
          >
              <Typography variant="h6">
              Submission Rate : 
            </Typography>
            <LinearProgress variant="determinate" value={submissionRate} style={{width: '300px'}}/>
            <Typography variant="body2" color="text.secondary">
            {submissionRate}%
          </Typography>
          </Grid></> : <></>}
        </Paper> : <></>}

        {filteredWeeks.length === 0 ? (
          <Paper sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="h6" gutterBottom>
              No weeks found
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {searchQuery ? 'Try a different search term.' : 'No weeks have been added to this course yet.'}
            </Typography>
          </Paper>
        ) : (
          <Grid container spacing={2}>
            {filteredWeeks.map((week) => (
              <Grid item xs={12} sm={6} md={4} key={week.id}>
                <Card>
                  <CardContent>
                    <Typography variant="h6">
                      {week.title}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      {week.description || 'No description available'}
                    </Typography>
                  </CardContent>
                  <CardActions>
                    <Button 
                      size="small" 
                      variant="contained"
                      onClick={() => handleWeekClick(week)}
                      sx={{ mr: 1 }}
                    >
                      View Materials
                    </Button>
                  </CardActions>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
      </Box>
    );
  };

  const renderMaterialsList = () => {
    if (!selectedCourse || !selectedWeek) return null;

    if (loading && materials.length === 0) {
      return (
        <Box sx={{ display: 'flex', justifyContent: 'center', my: 4 }}>
          <CircularProgress />
        </Box>
      );
    }

    const filteredMaterials = materials.filter(material => 
      material.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      material.description.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
      <Box>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
          <Button 
            variant="outlined" 
            onClick={handleBackToWeeks}
            sx={{ mr: 2 }}
          >
            Back to Weeks
          </Button>
          <Typography variant="h5" component="h1" sx={{ flexGrow: 1 }}>
            {selectedCourse.title} - {selectedWeek.title}
          </Typography>
        </Box>

        {error && (
          <Alert severity="error" sx={{ my: 2 }}>
            {error}
          </Alert>
        )}

        {filteredMaterials.length === 0 ? (
          <Paper sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="h6" gutterBottom>
              No materials found
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {searchQuery ? 'Try a different search term.' : 'No materials have been added to this week yet.'}
            </Typography>
          </Paper>
        ) : (
          <Grid container spacing={2}>
            {filteredMaterials.map((material) => (
              <Grid item xs={12} key={material.id}>
                <Card>
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                      {getMaterialTypeIcon(material.material_type)}
                      <Typography variant="h6">{material.title}</Typography>
                    </Box>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      {material.description}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
                      Type: {getMaterialTypeLabel(material.material_type)}
                    </Typography>
                    <Button
                      variant="outlined"
                      size="small"
                      href={material.content}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {material.material_type === 'assignment' ? 'View Assignment' : 'Open Material'}
                    </Button>
                    
                    {/* If this is an assignment, add button to submit work */}
                    {material.material_type === 'assignment' && (
                      <Button
                        variant="contained"
                        size="small"
                        color="primary"
                        sx={{ ml: 1 }}
                        onClick={() => handleOpenSubmissionDialog(material)}
                        disabled={(material.submissions && material.submissions.length > 0) ? true : false}
                      >
                        Submit Assignment
                      </Button>
                    )}
                    {(material.submissions && material.submissions.length > 0) ? <div>
                      <Typography variant="h6" component="h2" style={{marginTop: 20}}>
                        {"Submissions"}
                      </Typography>
                      {material.submissions.map(submission => {
                        return <div style={{display: 'flex', alignItems: 'center'}}>
                          <Typography variant="body2" color="text.secondary">
                            {submission.submission_url ? submission.submission_url : null}
                          </Typography>
                          {/* <CardActions> */}
                            <IconButton
                              color="primary" 
                              size="small"
                              onClick={() => window.open(submission.submission_url, '_blank')}
                            >
                              <EyeIcon />
                            </IconButton>
                            <IconButton
                              color="primary" 
                              size="small"
                              onClick={() => handleOpenSubmissionDialog(material)}
                            >
                              <EditIcon />
                            </IconButton>
                            <IconButton 
                              color="error" 
                              size="small"
                              onClick={() => handleDeleteMaterial(submission.id)}
                            >
                              <DeleteIcon />
                            </IconButton>
                          {/* </CardActions> */}
                        </div>
                      })}
                      </div> : null}
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}

        {/* Assignment Submission Dialog */}
        <Dialog 
          open={submissionDialogOpen} 
          onClose={handleCloseSubmissionDialog} 
          maxWidth="sm" 
          fullWidth
          PaperProps={{
            sx: {
              borderRadius: 2,
              p: 1
            }
          }}
        >
          <DialogTitle>
            {selectedAssignment ? `Submit Assignment: ${selectedAssignment.title}` : 'Submit Assignment'}
          </DialogTitle>
          <DialogContent>
            {submissionLoading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', my: 4 }}>
                <CircularProgress />
              </Box>
            ) : (
              <>
                {submissionError && (
                  <Alert severity="error" sx={{ mb: 2 }}>
                    {submissionError}
                  </Alert>
                )}
                
                {currentSubmission && (
                  <Alert severity="info" sx={{ mb: 2 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1 }}>
                      Current Submission Status: {currentSubmission.status?.toUpperCase()}
                    </Typography>
                    {currentSubmission.grade && (
                      <Typography component="div" variant="body2">
                        <strong>Grade:</strong> {currentSubmission.grade}
                      </Typography>
                    )}
                    {currentSubmission.feedback && (
                      <Typography component="div" variant="body2">
                        <strong>Feedback:</strong> {currentSubmission.feedback}
                      </Typography>
                    )}
                    <Typography variant="body2" sx={{ mt: 1 }}>
                      You can submit again to update your submission.
                    </Typography>
                  </Alert>
                )}
                
                <Typography variant="body2" sx={{ mb: 3, mt: 1 }}>
                  Please upload your assignment to Google Drive and paste the shared link below:
                </Typography>
                
                <TextField
                  fullWidth
                  label="Google Drive URL"
                  variant="outlined"
                  value={submissionUrl}
                  onChange={handleSubmissionUrlChange}
                  placeholder="https://drive.google.com/file/d/..."
                  sx={{ mb: 3 }}
                  helperText="Make sure to set the sharing permissions to 'Anyone with the link can view'"
                />
                
                {selectedAssignment && (
                  <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
                    <Button
                      variant="outlined"
                      startIcon={<DescriptionIcon />}
                      href={selectedAssignment.content}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      View Assignment Instructions
                    </Button>
                  </Box>
                )}
              </>
            )}
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button onClick={handleCloseSubmissionDialog} color="inherit">
              Cancel
            </Button>
            <Button 
              onClick={handleSubmitAssignment} 
              variant="contained"
              color="primary"
              disabled={!submissionUrl || submissionLoading}
            >
              {currentSubmission ? 'Update Submission' : 'Submit Assignment'}
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    );
  };

  const handleTermChange = (event: SelectChangeEvent) => {
    setTerm(event.target.value)
  }

  const showReportView = () => {
    setShowReport(!showReport);
  }

  const generateReport = async(course_id: number, term: string) => {
    await getReportData(course_id, parseInt(term));
    await getAssignmentCount(course_id, parseInt(term));
  }

  const handleDeleteMaterial = (materialId: number | undefined) => {
    if (materialId)
      deleteAssignmentSubmission(materialId);
  }

  const renderContent = () => {
    if (selectedWeek && selectedCourse) {
      return renderMaterialsList();
    } else if (selectedCourse) {
      return renderWeeksList();
    } else {
      return renderCoursesList();
    }
  };

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Study Materials
      </Typography>

      <Paper sx={{ p: 2, mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12}>
            <TextField
              fullWidth
              variant="outlined"
              placeholder="Search materials..."
              value={searchQuery}
              onChange={handleSearchChange}
              InputProps={{
                startAdornment: (
                  <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />
                ),
              }}
            />
          </Grid>
        </Grid>
      </Paper>

      <Divider sx={{ my: 2 }} />
      
      {renderContent()}
    </Box>
  );
};

export default StudyMaterials;